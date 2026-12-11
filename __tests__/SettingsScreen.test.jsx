/* eslint-env jest */
import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { PaperProvider } from 'react-native-paper';

const mockSignOut = jest.fn(async () => {});
const mockApiFetch = jest.fn();

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ signOut: mockSignOut }),
}));
jest.mock('../src/config/api', () => ({
  apiFetch: (...args) => mockApiFetch(...args),
}));

import SettingsScreen from '../src/screens/more/SettingsScreen';

async function render() {
  let tree;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <PaperProvider>
        <SettingsScreen navigation={{ navigate: jest.fn() }} />
      </PaperProvider>,
    );
  });
  return tree;
}

function pressDeleteRow(tree) {
  const row = tree.root
    .findAll((n) => typeof n.props.onPress === 'function')
    .find((n) =>
      n.findAll((c) => c.props.children === 'Excluir minha conta').length > 0,
    );
  return ReactTestRenderer.act(async () => row.props.onPress());
}

function confirmLastAlert() {
  const call = Alert.alert.mock.calls.at(-1);
  const destructive = call[2].find((b) => b.style === 'destructive');
  return ReactTestRenderer.act(async () => destructive.onPress());
}

describe('SettingsScreen — excluir conta', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('pede confirmação, chama DELETE /users/me e sai da conta', async () => {
    mockApiFetch.mockResolvedValueOnce({ success: true });
    const tree = await render();

    await pressDeleteRow(tree);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Excluir conta',
      expect.any(String),
      expect.any(Array),
    );
    expect(mockApiFetch).not.toHaveBeenCalled();

    await confirmLastAlert();
    expect(mockApiFetch).toHaveBeenCalledWith('/users/me', {
      method: 'DELETE',
      authRequired: true,
    });
    expect(mockSignOut).toHaveBeenCalled();
  });

  it('mostra o motivo quando o backend recusa', async () => {
    mockApiFetch.mockRejectedValueOnce(
      new Error('HTTP 403 - Você é o único responsável pela igreja "X".'),
    );
    const tree = await render();

    await pressDeleteRow(tree);
    await confirmLastAlert();

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenLastCalledWith(
      'Não foi possível excluir',
      'Você é o único responsável pela igreja "X".',
    );
  });
});
